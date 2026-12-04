import 'package:flutter/material.dart';
import 'package:mobile/core/constants/app_copy.dart';
import 'package:mobile/core/theme/app_theme.dart';

/// Top of the login card when the server ping got no answer.
class ConnectionNotice extends StatelessWidget {
  const ConnectionNotice({
    super.key,
    required this.onRetry,
    this.checking = false,
  });

  final VoidCallback onRetry;
  final bool checking;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      container: true,
      child: Container(
        padding: const EdgeInsets.fromLTRB(12, 10, 4, 12),
        decoration: BoxDecoration(
          color: AppColors.noticeFill,
          border: Border.all(color: AppColors.noticeBorder),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.only(top: 2),
              child: Icon(
                Icons.wifi_off_rounded,
                size: 20,
                color: AppColors.error,
              ),
            ),
            const SizedBox(width: 10),
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    AppCopy.networkErrorTitle,
                    style: TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w800,
                      color: AppColors.noticeText,
                    ),
                  ),
                  SizedBox(height: 3),
                  Text(
                    AppCopy.networkError,
                    style: TextStyle(
                      fontSize: 13.5,
                      height: 1.35,
                      color: AppColors.ink,
                    ),
                  ),
                ],
              ),
            ),
            TextButton(
              onPressed: checking ? null : onRetry,
              style: TextButton.styleFrom(
                foregroundColor: AppColors.noticeText,
                visualDensity: VisualDensity.compact,
              ),
              child: checking
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: AppColors.noticeText,
                      ),
                    )
                  : const Text(
                      AppCopy.networkRetry,
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
