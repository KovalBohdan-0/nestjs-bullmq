import { IsString, IsNotEmpty, IsNumber, IsOptional, Min, Max } from 'class-validator';

export class ResizeImageDto {
  @IsString()
  @IsNotEmpty()
  sourcePath!: string;

  @IsString()
  @IsNotEmpty()
  outputPath!: string;

  @IsNumber()
  @Min(1)
  @Max(10000)
  width!: number;

  @IsNumber()
  @Min(1)
  @Max(10000)
  height!: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(100)
  quality?: number;
}
