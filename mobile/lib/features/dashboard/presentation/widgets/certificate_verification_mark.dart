import 'package:flutter/material.dart';
import '../utils/certificate_palette.dart';
import 'certificate_qr_code.dart';

/// QR to the public verify page, with the code and certified name under it, so
/// a printed copy can be checked by scanning or by typing the code.
///
/// Sized from the sheet width so the phone view and the PDF capture match.
class CertificateVerificationMark extends StatelessWidget {
  const CertificateVerificationMark({
    super.key,
    required this.url,
    required this.code,
    required this.recipientName,
    required this.sheetWidth,
    this.design = CertificateQrDesign.classic,
    this.color = certificateInk,
    this.size = defaultSize,
  });

  final String url;
  final String code;
  final String recipientName;
  final double sheetWidth;

  /// The template's QR design and colour; the plain black square by default.
  final CertificateQrDesign design;
  final Color color;

  /// The mark's width as a percent of the sheet's width, set in the portal.
  /// The code is half of it; its white margin and captions scale with it.
  final double size;

  /// Same limits as the portal and server (`QR_SIZE_MIN` / `QR_SIZE_MAX`);
  /// at the minimum the code is about 2 cm wide on a printed landscape A4
  /// sheet and 1.5 cm on a portrait one; both scan on ordinary phones.
  static const defaultSize = 17.0;
  static const minSize = 14.0;
  static const maxSize = 30.0;

  /// The mark's width and height as shares of the sheet's width at [size];
  /// the portal's QR stand-in uses the same (`QR_MARK_WIDTH_CQW` /
  /// `QR_MARK_HEIGHT_CQW` at the default size).
  static double widthFactorFor(double size) => _clamp(size) / 100;
  static double heightFactorFor(double size) =>
      0.148 * _clamp(size) / defaultSize;

  static double _clamp(double size) => size.clamp(minSize, maxSize);

  @override
  Widget build(BuildContext context) {
    final scale = _clamp(size) / defaultSize;
    final qrSize = sheetWidth * 0.085 * scale;
    final captionSize = sheetWidth * 0.0105 * scale;

    return SizedBox(
      width: sheetWidth * widthFactorFor(size),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Four modules of white around the code (its quiet zone), so text
          // or artwork beside it can't stop a scanner finding the corners.
          Container(
            color: Colors.white,
            padding: EdgeInsets.all(qrSize / 8),
            child: CertificateQrCode(
              data: url,
              size: qrSize,
              design: design,
              color: color,
            ),
          ),
          SizedBox(height: sheetWidth * 0.004 * scale),
          Text(
            code,
            maxLines: 1,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: captionSize,
              color: certificateInk,
              fontWeight: FontWeight.w600,
              letterSpacing: captionSize * 0.04,
              height: 1.3,
            ),
          ),
          if (recipientName.isNotEmpty)
            Text(
              'Certified: $recipientName',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: captionSize * 0.9,
                color: certificateInkMuted,
                height: 1.3,
              ),
            ),
          Text(
            'Scan to verify',
            maxLines: 1,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: captionSize * 0.85,
              color: certificateInkMuted,
              height: 1.3,
            ),
          ),
        ],
      ),
    );
  }
}
