import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { productDto } from './products.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list() {
    return this.products.list();
  }

  @Post()
  create(@Body(new Zod(productDto)) body: z.infer<typeof productDto>) {
    return this.products.create(body);
  }

  @Put(':id')
  update(@Param('id', ObjectIdPipe) id: string, @Body(new Zod(productDto)) body: z.infer<typeof productDto>) {
    return this.products.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ObjectIdPipe) id: string) {
    return this.products.remove(id);
  }
}
