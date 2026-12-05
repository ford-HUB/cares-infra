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
  });

  final String url;
  final String code;
  final String recipientName;
  final double sheetWidth;

  /// The template's QR design and colour; the plain black square by default.
  final CertificateQrDesign design;
  final Color color;

  /// The mark's size as shares of the sheet's width; the portal's QR stand-in
  /// uses the same (`QR_MARK_WIDTH_CQW` / `QR_MARK_HEIGHT_CQW`).
  static const widthFactor = 0.17;
  static const heightFactor = 0.148;

  @override
  Widget build(BuildContext context) {
    final qrSize = sheetWidth * 0.085;
    final captionSize = sheetWidth * 0.0105;

    return SizedBox(
      width: sheetWidth * widthFactor,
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
          SizedBox(height: sheetWidth * 0.004),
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
