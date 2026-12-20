import { z, type ZodString, type ZodObject } from "zod";
import { SampleFileType } from "../../../../shared/types";
import { validateMetadataDescriptionColumn, validateMetadataFile } from "$lib/validation";

const requiredString = (): ZodString => z.string().nonempty("Required value");

const baseSchema = z
  .object({
    sampleFileType: requiredString(),
    modelFile: requiredString(),
    metadataFile: z.object({
      filePath: z.string(),
      delimiter: z.string().length(1),
      descriptionColumn: z.string()
    }),
    outputReportFile: requiredString()
  })
  .superRefine(async (data, ctx) => {
    const filePath = data.metadataFile.filePath;
    console.log(`Metadata file path is ${filePath}`)
    if (filePath) {
      console.log("Got file path!")
      const metadataFileResult = await validateMetadataFile(filePath, data.metadataFile.delimiter);
      console.log(`Metadata file result: ${JSON.stringify(metadataFileResult)}`)
      if (!metadataFileResult.success) {
        ctx.addIssue({
          code: "custom",
          message: metadataFileResult.message,
          path: ["metadataFile", "filePath"]
        });
      } else {
        // Don't show an error on the description column if
        // file validation has failed as that is the main problem - but
        // only check if there is a file path
        const descriptionColumnResult = await validateMetadataDescriptionColumn(
          data.metadataFile.descriptionColumn
        );
        if (!descriptionColumnResult.success) {
          console.log(`description valudation failed with error: ${descriptionColumnResult.message}`);
          ctx.addIssue({
            code: "custom",
            message: descriptionColumnResult.message,
            path: ["metadataFile", "descriptionColumn"]
          });
        }
      }
    }
  });

const bamSchema = baseSchema.safeExtend({
  sampleFileType: z.literal(SampleFileType.BAM),
  bamLoc: requiredString()
});

const fastqSchema = baseSchema.safeExtend({
  sampleFileType: z.literal(SampleFileType.FASTQ),
  fastqDir: requiredString(),
  outputBamDir: requiredString()
});

export const runParametersSchema = () =>
  z.discriminatedUnion("sampleFileType", [bamSchema, fastqSchema]);
