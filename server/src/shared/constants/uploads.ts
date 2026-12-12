import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

/**
 * Multer reads multipart file names as Latin-1 unless told otherwise, so a
 * browser's UTF-8 name ("Año", "—") arrives garbled ("AÃ±o"). Pass this to an
 * upload interceptor wherever the original file name is shown or stored.
 */
export const UTF8_FILE_NAMES: MulterOptions = { defParamCharset: 'utf8' };
