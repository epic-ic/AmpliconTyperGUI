import { z, type ZodString, type ZodObject } from "zod";
import {SampleFileType} from "../../../../shared/types";
import {validateMetadataDescriptionColumn, validateMetadataFile} from "$lib/validation";

const requiredString = (): ZodString => z.string().nonempty("Required value");

const baseSchema = z.object({
    sampleFileType: requiredString(),
    modelFile: requiredString(),
    metadataFile: z.string(),
    metadataFileDelimiter: z.string().length(1),
    metadataFileDescriptionColumn: z.string(),
    outputReportFile: requiredString(),
  }).superRefine(async (data, ctx) => {
    const metadataFileResult = await validateMetadataFile(data.metadataFile, data.metadataFileDelimiter);
    if (!metadataFileResult.success) {
        ctx.addIssue({
            code: "custom",
            message: metadataFileResult.message,
            path: ["metadataFile"]
        });
    } else {
      // Don't show an error on the description column if
      // file validation has failed as that is the main problem
      const descriptionColumnResult = await validateMetadataDescriptionColumn(data.metadataFileDescriptionColumn);
      if (!descriptionColumnResult.success) {
          ctx.addIssue({
              code: "custom",
              message: descriptionColumnResult.message,
              path: ["metadataFileDescriptionColumn"]
          });
      }
    }
  });

const bamSchema = baseSchema.safeExtend({
    sampleFileType: z.literal(SampleFileType.BAM),
    bamLoc: requiredString(),
});

const fastqSchema = baseSchema.safeExtend({
    sampleFileType: z.literal(SampleFileType.FASTQ),
    fastqDir: requiredString(),
    outputBamDir: requiredString()
});

export const runParametersSchema = () => z.discriminatedUnion("sampleFileType", [
    bamSchema,
    fastqSchema
]);
