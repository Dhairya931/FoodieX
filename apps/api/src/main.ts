import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { createRouteHandler } from 'uploadthing/express';
import { uploadRouter } from './uploadthing/upload-router';
import express from "express";
import {NestExpressApplication} from '@nestjs/platform-express'


async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule,{
    rawBody: true,
  });
//   app.use(express.json({ limit: "50mb" }));
// app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  app.enableCors();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.originalUrl);
  next();
});

  app.use(
    '/api/uploadthing',
    createRouteHandler({
      router:uploadRouter,
      config:{
        token: process.env.UPLOADTHING_TOKEN!,
      },
    }),
  );

  const port=process.env.PORT ?? 3000;

  await app.listen(port);
  console.log("Server is running on :", port)
}
void bootstrap();
