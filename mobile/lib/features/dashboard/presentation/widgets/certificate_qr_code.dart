import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

/// The QR designs a template can pick in the portal; must match the server's
/// `CERTIFICATE_QR_DESIGNS` and the portal's `certificate-qr.ts`. Only the
/// drawing of modules and corner eyes changes, so every design scans the same.
/// Unknown values draw as `classic`, the plain square code.
enum CertificateQrDesign {
  classic(roundModules: false, roundedEyes: false),
  dots(roundModules: true, roundedEyes: false),
  rounded(roundModules: true, roundedEyes: true),
  roundEyes(roundModules: false, roundedEyes: true);

  const CertificateQrDesign({
    required this.roundModules,
    required this.roundedEyes,
  });

  /// Data modules as round dots instead of squares.
  final bool roundModules;

  /// Corner eyes as rounded squares. Not circles: scanners find the eyes by
  /// their square outline, and full circles fail stricter decoders.
  final bool roundedEyes;

  static CertificateQrDesign fromName(String? name) => switch (name) {
    'dots' => dots,
    'rounded' => rounded,
    'round_eyes' => roundEyes,
    _ => classic,
  };
}

/// A scannable QR for [data] in [design], drawn edge to edge with no margin;
/// the caller supplies the white quiet zone. Same geometry as the portal's
/// `CertificateQrCode`, so the customizer preview is what prints.
class CertificateQrCode extends StatelessWidget {
  const CertificateQrCode({
    super.key,
    required this.data,
    required this.size,
    required this.color,
    this.design = CertificateQrDesign.classic,
  });

  final String data;
  final double size;
  final Color color;
  final CertificateQrDesign design;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Certificate verification QR code',
      image: true,
      child: CustomPaint(
        size: Size.square(size),
        painter: _CertificateQrPainter(
          // M keeps the code scannable through print wear and smudges.
          image: QrImage(
            QrCode.fromData(
              data: data,
              errorCorrectLevel: QrErrorCorrectLevel.M,
            ),
          ),
          design: design,
          color: color,
        ),
      ),
    );
  }
}

/// Finder patterns ("eyes") are 7 modules square, in three corners.
const _eye = 7;

/// Corner radii of a rounded eye, in modules: ring, its hole, and the centre.
/// Kept small enough that strict decoders still find the eyes.
const _eyeRingRadius = 0.7;
const _eyeHoleRadius = 0.4;
const _eyeDotRadius = 0.3;

class _CertificateQrPainter extends CustomPainter {
  _CertificateQrPainter({
    required this.image,
    required this.design,
    required this.color,
  });

  final QrImage image;
  final CertificateQrDesign design;
  final Color color;

  bool _isEye(int row, int col, int count) {
    final top = row < _eye;
    final left = col < _eye;
    return (top && left) ||
        (top && col >= count - _eye) ||
        (row >= count - _eye && left);
  }

  @override
  void paint(Canvas canvas, Size size) {
    final count = image.moduleCount;
    final unit = size.width / count;
    final paint = Paint()
      ..color = color
      ..isAntiAlias = design.roundModules || design.roundedEyes;

    canvas.save();
    canvas.scale(unit);

    for (var row = 0; row < count; row++) {
      for (var col = 0; col < count; col++) {
        if (_isEye(row, col, count) || !image.isDark(row, col)) continue;
        if (design.roundModules) {
          canvas.drawCircle(Offset(col + 0.5, row + 0.5), 0.5, paint);
        } else {
          // A hair over 1 so neighbours meet without seams.
          canvas.drawRect(
            Rect.fromLTWH(col.toDouble(), row.toDouble(), 1.02, 1.02),
            paint,
          );
        }
      }
    }

    for (final (row, col) in [(0, 0), (0, count - _eye), (count - _eye, 0)]) {
      _drawEye(canvas, paint, col.toDouble(), row.toDouble());
    }

    canvas.restore();
  }

  void _drawEye(Canvas canvas, Paint paint, double x, double y) {
    final rounded = design.roundedEyes;
    RRect square(double left, double top, double side, double radius) =>
        RRect.fromRectAndRadius(
          Rect.fromLTWH(left, top, side, side),
          Radius.circular(rounded ? radius : 0),
        );

    final ring = Path()
      ..fillType = PathFillType.evenOdd
      ..addRRect(square(x, y, 7, _eyeRingRadius))
      ..addRRect(square(x + 1, y + 1, 5, _eyeHoleRadius));
    canvas.drawPath(ring, paint);
    canvas.drawRRect(square(x + 2, y + 2, 3, _eyeDotRadius), paint);
  }

  @override
  bool shouldRepaint(_CertificateQrPainter old) =>
      old.image != image || old.design != design || old.color != color;
}
