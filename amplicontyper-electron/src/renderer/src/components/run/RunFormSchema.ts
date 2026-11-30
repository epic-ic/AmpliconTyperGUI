import { z, type ZodString, type ZodObject } from "zod";
import {SampleFileType} from "../../../../shared/types";

const requiredString = (): ZodString => z.string().nonempty("Required value");

const baseSchema = z.object({
    sampleFileType: requiredString(),
    modelFile: requiredString(),
    metadataFile: z.string(),
    metadataFileDelimiter: z.string().length(1),
    metadataFileDescriptionColumn: z.string(),
    outputReportFile: requiredString(),
  });

const bamSchema = baseSchema.extend({
    sampleFileType: z.literal("BAM"),
    bamLoc: requiredString(),
});

const fastqSchema = baseSchema.extend({
    sampleFileType: z.literal("FASTQ"),
    fastqDir: requiredString(),
    outputBamDir: requiredString()
});

export const runParametersSchema = () => z.discriminatedUnion("sampleFileType", [
    bamSchema,
    fastqSchema
]);
