import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../utils/certificate_palette.dart';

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
  });

  final String url;
  final String code;
  final String recipientName;
  final double sheetWidth;

  @override
  Widget build(BuildContext context) {
    final qrSize = sheetWidth * 0.085;
    final captionSize = sheetWidth * 0.0105;

    return SizedBox(
      width: sheetWidth * 0.17,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            color: Colors.white,
            padding: EdgeInsets.all(sheetWidth * 0.004),
            child: QrImageView(
              data: url,
              version: QrVersions.auto,
              size: qrSize,
              padding: EdgeInsets.zero,
              gapless: true,
              // M keeps the code scannable through print wear and smudges.
              errorCorrectionLevel: QrErrorCorrectLevel.M,
              backgroundColor: Colors.white,
              eyeStyle: const QrEyeStyle(
                eyeShape: QrEyeShape.square,
                color: certificateInk,
              ),
              dataModuleStyle: const QrDataModuleStyle(
                dataModuleShape: QrDataModuleShape.square,
                color: certificateInk,
              ),
              semanticsLabel: 'Certificate verification QR code',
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
