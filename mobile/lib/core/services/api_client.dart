import 'dart:async';
import 'dart:convert';
import 'dart:io' show HandshakeException, Platform, SocketException;

import 'package:flutter/foundation.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:http/http.dart' as http;
import 'package:mobile/core/constants/app_copy.dart';
import 'package:mobile/core/services/auth_session.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode, this.errors});

  final String message;
  final int? statusCode;
  final dynamic errors;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({http.Client? client}) : _client = client ?? http.Client();

  static const String apiVersion = 'v1';

  final http.Client _client;

  static bool get isProduction =>
      dotenv.env['APP_ENV']?.trim().toLowerCase() == 'production';

  String get baseUrl {
    final key = isProduction ? 'PRODUCTION_ORIGIN' : 'DEVELOPMENT_ORIGIN';
    final configured = dotenv.env[key]?.trim();
    if (configured == null || configured.isEmpty) {
      throw ApiException('$key is not configured in .env');
    }
    return configured.endsWith('/')
        ? configured.substring(0, configured.length - 1)
        : configured;
  }

  Uri uri(String path) {
    var normalizedPath = path.startsWith('/') ? path : '/$path';
    final versionPrefix = '/$apiVersion';
    if (!normalizedPath.startsWith('$versionPrefix/')) {
      normalizedPath = '$versionPrefix$normalizedPath';
    }
    return Uri.parse('$baseUrl$normalizedPath');
  }

  static const Duration pingTimeout = Duration(seconds: 5);

  /// Liveness ping against the unversioned `/health` route; false when the
  /// server cannot be reached (offline, DNS, server down, timeout).
  Future<bool> ping() async {
    try {
      await _client.get(Uri.parse('$baseUrl/health')).timeout(pingTimeout);
      return true;
    } catch (_) {
      return false;
    }
  }

  /// True for the [ApiException] thrown when a request got no answer at all.
  static bool isNetworkError(Object error) =>
      error is ApiException && error.message == AppCopy.networkError;

  Future<Map<String, dynamic>> getJson(
    String path, {
    bool authenticate = true,
  }) async {
    return _guard(() async {
      final response = await _client
          .get(uri(path), headers: _jsonHeaders(authenticate: authenticate))
          .timeout(const Duration(seconds: 30));
      return _parseResponse(response, authenticated: authenticate);
    }, path);
  }

  /// Merged over the defaults, e.g. an `Idempotency-Key`.
  Future<Map<String, dynamic>> postJson(
    String path, {
    required Map<String, dynamic> body,
    Duration timeout = const Duration(seconds: 30),
    bool authenticate = true,
    Map<String, String>? headers,
  }) async {
    return _guard(() async {
      final response = await _client
          .post(
            uri(path),
            headers: {
              ..._jsonHeaders(authenticate: authenticate),
              ...?headers,
            },
            body: jsonEncode(body),
          )
          .timeout(timeout);
      return _parseResponse(response, authenticated: authenticate);
    }, path);
  }

  /// Pass false when a 401 means a wrong credential in the body (e.g. current
  /// password), not a dropped session.
  Future<Map<String, dynamic>> putJson(
    String path, {
    required Map<String, dynamic> body,
    Duration timeout = const Duration(seconds: 30),
    bool authenticate = true,
    bool endSessionOnUnauthorized = true,
  }) async {
    return _guard(() async {
      final response = await _client
          .put(
            uri(path),
            headers: _jsonHeaders(authenticate: authenticate),
            body: jsonEncode(body),
          )
          .timeout(timeout);
      return _parseResponse(
        response,
        authenticated: authenticate,
        endSessionOnUnauthorized: endSessionOnUnauthorized,
      );
    }, path);
  }

  Future<Map<String, dynamic>> patchJson(
    String path, {
    required Map<String, dynamic> body,
    Duration timeout = const Duration(seconds: 30),
    bool authenticate = true,
  }) async {
    return _guard(() async {
      final response = await _client
          .patch(
            uri(path),
            headers: _jsonHeaders(authenticate: authenticate),
            body: jsonEncode(body),
          )
          .timeout(timeout);
      return _parseResponse(response, authenticated: authenticate);
    }, path);
  }

  Future<Map<String, dynamic>> deleteJson(
    String path, {
    bool authenticate = true,
  }) async {
    return _guard(() async {
      final response = await _client
          .delete(uri(path), headers: _jsonHeaders(authenticate: authenticate))
          .timeout(const Duration(seconds: 30));
      return _parseResponse(response, authenticated: authenticate);
    }, path);
  }

  Future<Map<String, dynamic>> postMultipart(
    String path, {
    required Map<String, String> fields,
    required List<http.MultipartFile> files,
    bool authenticate = true,
  }) {
    return _sendMultipart(
      'POST',
      path,
      fields: fields,
      files: files,
      authenticate: authenticate,
    );
  }

  Future<Map<String, dynamic>> putMultipart(
    String path, {
    required Map<String, String> fields,
    required List<http.MultipartFile> files,
    bool authenticate = true,
  }) {
    return _sendMultipart(
      'PUT',
      path,
      fields: fields,
      files: files,
      authenticate: authenticate,
    );
  }

  Future<Map<String, dynamic>> _sendMultipart(
    String method,
    String path, {
    required Map<String, String> fields,
    required List<http.MultipartFile> files,
    required bool authenticate,
  }) async {
    return _guard(() async {
      final request = http.MultipartRequest(method, uri(path))
        ..headers.addAll(authHeaders(authenticate: authenticate))
        ..fields.addAll(fields)
        ..files.addAll(files);

      final streamed = await _client
          .send(request)
          .timeout(const Duration(seconds: 60));
      final response = await http.Response.fromStream(streamed);
      return _parseResponse(response, authenticated: authenticate);
    }, path);
  }

  /// For requests built elsewhere (multipart uploads, `Image.network`).
  Map<String, String> authHeaders({bool authenticate = true}) {
    if (!authenticate) return const {};
    final token = AuthSession.accessToken;
    if (token == null || token.isEmpty) return const {};
    return {'Authorization': 'Bearer $token'};
  }

  Future<Map<String, dynamic>> _guard(
    Future<Map<String, dynamic>> Function() request,
    String path,
  ) async {
    try {
      return await request();
    } on ApiException {
      rethrow;
    } catch (e) {
      // Details stay in the debug log; users get one plain line.
      debugPrint('API ${uri(path)} failed: $e');
      if (_isNetworkFailure(e)) {
        throw ApiException(AppCopy.networkError);
      }
      throw ApiException(AppCopy.unexpectedServerResponse);
    }
  }

  Map<String, dynamic> _parseResponse(
    http.Response response, {
    bool authenticated = false,
    bool endSessionOnUnauthorized = true,
  }) {
    Map<String, dynamic>? body;
    if (response.body.isNotEmpty) {
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) {
        body = decoded;
      }
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final message =
          body?['message'] as String? ??
          'Request failed (${response.statusCode})';
      // A 401 on an authenticated request means the session was dropped; a 401
      // from login is a wrong password.
      if (response.statusCode == 401 &&
          authenticated &&
          endSessionOnUnauthorized &&
          AuthSession.isSignedIn) {
        AuthSession.notifySessionEnded(message);
      }
      throw ApiException(
        message,
        statusCode: response.statusCode,
        errors: body?['errors'],
      );
    }

    if (body == null) {
      throw ApiException('Empty response from server');
    }

    if (body['ok'] != true) {
      throw ApiException(
        body['message'] as String? ?? 'Request failed',
        statusCode: response.statusCode,
        errors: body['errors'],
      );
    }

    return body;
  }

  /// Shows as "CARES app · Android" in connected devices instead of the Dart
  /// default.
  static final String userAgent =
      'CARES-Mobile (${Platform.operatingSystem}; '
      '${Platform.operatingSystemVersion})';

  Map<String, String> _jsonHeaders({bool authenticate = true}) {
    return {
      'Content-Type': 'application/json',
      'User-Agent': userAgent,
      ...authHeaders(authenticate: authenticate),
    };
  }
}

/// No answer at all: no route, DNS failure, refused/reset socket, TLS failure,
/// or the request timed out.
bool _isNetworkFailure(Object error) =>
    error is SocketException ||
    error is TimeoutException ||
    error is HandshakeException ||
    error is http.ClientException;
