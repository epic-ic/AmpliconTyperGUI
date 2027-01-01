import { EventEmitter, once } from "node:events";
import { PassThrough } from "node:stream";
import { expect, test, vi } from "vitest";
import { AmpliconTyperRunner } from "../../../src/main/ampliconTyperRunner";

const { spawn, exec } = vi.hoisted(() => ({
  spawn: vi.fn(),
  exec: vi.fn()
}));
vi.mock("child_process", () => ({ spawn, exec }));

test("keeps output stream open for late stderr (i.e. even after stdout ends) until the child process closes", async () => {
  const proc = Object.assign(new EventEmitter(), {
    stdout: new PassThrough(),
    stderr: new PassThrough()
  });
  spawn.mockReturnValue(proc);
  const output = new PassThrough();
  const run = new AmpliconTyperRunner("/exe", "/bin").runAmpliconTyper(
    {
      parameters: { bamDir: "/bams", modelFile: "/model.pkl", outputReportFile: "/report.html" },
      settings: {}
    },
    output
  );

  proc.stdout.end("stdout\n");
  await once(proc.stdout, "end");
  expect(output.writableEnded).toBe(false);
  proc.stderr.end("late stderr\n");
  await once(proc.stderr, "end");
  expect(output.writableEnded).toBe(false);

  const finished = once(output, "finish");
  proc.emit("close", 0);
  await Promise.all([run, finished]);
  expect(output.read(output.readableLength).toString()).toBe("stdout\nlate stderr\n");
});
