import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/api-exception.filter";
import { ApiLoggingInterceptor } from "./common/api-logging.interceptor";
import type { AppRequest } from "./common/http-request";
import { getRequestId } from "./common/requester";

type ResponseLike = {
  setHeader: (name: string, value: string) => void;
};

type NextLike = () => void;

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new ApiLoggingInterceptor());
  app.use((req: AppRequest, res: ResponseLike, next: NextLike) => {
    const requestId = getRequestId(req.headers);
    req.requestId = requestId;
    req.headers["x-request-id"] = requestId;
    res.setHeader("x-request-id", requestId);
    next();
  });

  const port = Number(process.env.PORT ?? "4000");
  await app.listen(port, "127.0.0.1");
}

void bootstrap();
