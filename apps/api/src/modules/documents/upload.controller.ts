import { BadRequestException, Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { extractText, MAX_FILE_BYTES } from './file-text';

@Controller('documents')
export class UploadController {
  constructor(private readonly documents: DocumentsService) {}

  @Post('upload') @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES, files: 1 } }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choose a file');
    const title = Buffer.from(file.originalname, 'latin1').toString('utf8').slice(0, 200);
    return this.documents.create({ title, content: await extractText(title, file.buffer) });
  }
}
