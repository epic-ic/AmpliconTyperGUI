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
  });//.superRefine(() => {
    // DO THESE STEPS IN A DIFFERENT MODULE
    // 1. read metadata file, if path is set
    // 2. determine if file is valid delimited file (by path and delimiter)
    // 3. if it is, make list of available columns and set in the store
    // 4. check if currently set description column is in this list - if not, clear value
  //});

const bamSchema = baseSchema.extend({
    sampleFileType: z.literal(SampleFileType.BAM),
    bamLoc: requiredString(),
});

const fastqSchema = baseSchema.extend({
    sampleFileType: z.literal(SampleFileType.FASTQ),
    fastqDir: requiredString(),
    outputBamDir: requiredString()
});

export const runParametersSchema = () => z.discriminatedUnion("sampleFileType", [
    bamSchema,
    fastqSchema
]);
