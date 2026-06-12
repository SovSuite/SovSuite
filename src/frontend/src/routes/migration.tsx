import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertCircle,
  CheckCircle,
  FileArchive,
  FileText,
  FolderOpen,
  Image,
  Music,
  Upload,
  Video,
} from "lucide-react";
import { useCallback, useState } from "react";

interface ZipEntry {
  name: string;
  size: number;
  type: "document" | "image" | "audio" | "video" | "archive" | "other";
}

interface MigrationJob {
  id: string;
  filename: string;
  totalFiles: number;
  processedFiles: number;
  status: "pending" | "processing" | "completed" | "failed";
  entries: ZipEntry[];
  error?: string;
}

function getFileType(filename: string): ZipEntry["type"] {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  if (["doc", "docx", "pdf", "txt", "rtf", "odt"].includes(ext))
    return "document";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext))
    return "image";
  if (["mp3", "wav", "flac", "aac", "ogg"].includes(ext)) return "audio";
  if (["mp4", "avi", "mkv", "mov", "wmv"].includes(ext)) return "video";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive";
  return "other";
}

function getFileIcon(type: ZipEntry["type"]) {
  switch (type) {
    case "document":
      return <FileText className="h-4 w-4 text-primary" />;
    case "image":
      return <Image className="h-4 w-4 text-green-500" />;
    case "audio":
      return <Music className="h-4 w-4 text-yellow-500" />;
    case "video":
      return <Video className="h-4 w-4 text-red-500" />;
    case "archive":
      return <FileArchive className="h-4 w-4 text-purple-500" />;
    default:
      return <FileText className="h-4 w-4 text-muted-foreground" />;
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`;
}

export default function MigrationPage() {
  const [jobs, setJobs] = useState<MigrationJob[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  const processZipFile = useCallback(async (file: File) => {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(file);

    const jobId = `job-${Date.now()}`;
    const entries: ZipEntry[] = [];

    zip.forEach((relativePath, zipEntry) => {
      if (!zipEntry.dir) {
        entries.push({
          name: relativePath,
          size: 0,
          type: getFileType(relativePath),
        });
      }
    });

    const newJob: MigrationJob = {
      id: jobId,
      filename: file.name,
      totalFiles: entries.length,
      processedFiles: 0,
      status: "pending",
      entries,
    };

    setJobs((prev) => [newJob, ...prev]);
    setSelectedJobId(jobId);

    // Simulate processing
    setTimeout(() => {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: "processing" } : j)),
      );

      let processed = 0;
      const interval = setInterval(() => {
        processed += Math.floor(Math.random() * 5) + 1;
        if (processed >= entries.length) {
          processed = entries.length;
          clearInterval(interval);
          setJobs((prev) =>
            prev.map((j) =>
              j.id === jobId
                ? { ...j, processedFiles: processed, status: "completed" }
                : j,
            ),
          );
        } else {
          setJobs((prev) =>
            prev.map((j) =>
              j.id === jobId ? { ...j, processedFiles: processed } : j,
            ),
          );
        }
      }, 300);
    }, 500);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file?.name.endsWith(".zip")) {
        processZipFile(file);
      }
      e.target.value = "";
    },
    [processZipFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file?.name.endsWith(".zip")) {
        processZipFile(file);
      }
    },
    [processZipFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  return (
    <div className="space-y-6 p-6 bg-white min-h-screen">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0F172A]">
          Migration Dashboard
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Import legacy Google Workspace or Microsoft 365 data via ZIP archives
        </p>
      </div>

      {/* Upload Zone */}
      <div className="relative blob-bg rounded-lg">
        <Card
          className={`relative border-2 border-dashed transition-colors bg-white ${
            isDragging ? "border-[#2563EB] bg-[#EFF6FF]" : "border-[#E2E8F0]"
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <CardContent className="relative flex flex-col items-center justify-center py-12">
            <div className="rounded-full bg-[#F8FAFC] p-4 mb-4">
              <Upload className="h-8 w-8 text-[#2563EB]" />
            </div>
            <p className="text-lg font-medium text-[#0F172A]">
              Drop ZIP archive here
            </p>
            <p className="text-sm text-[#475569] mt-1">
              or click to browse for Google Takeout or Microsoft export files
            </p>
            <input
              data-ocid="migration.upload_input"
              type="file"
              accept=".zip"
              onChange={handleFileInput}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Jobs List */}
        <Card className="bg-white border border-[#E2E8F0] shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[#0F172A] font-display">
              <FolderOpen className="h-4 w-4 text-[#2563EB]" />
              Migration Jobs
            </CardTitle>
            <CardDescription className="text-[#475569]">
              Recent import operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            {jobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-[#475569]">
                <FileArchive className="mb-2 h-8 w-8 opacity-50" />
                <p className="text-sm">No migration jobs yet</p>
                <p className="text-xs mt-1">Upload a ZIP to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job, idx) => (
                  <button
                    type="button"
                    key={job.id}
                    data-ocid={`migration.job.item.${idx + 1}`}
                    onClick={() => setSelectedJobId(job.id)}
                    className={`w-full rounded-md border p-3 text-left transition-colors ${
                      selectedJobId === job.id
                        ? "border-[#2563EB] bg-[#EFF6FF]"
                        : "border-[#E2E8F0] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#0F172A] truncate">
                        {job.filename}
                      </span>
                      <Badge
                        className={
                          job.status === "completed"
                            ? "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
                            : job.status === "failed"
                              ? "bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]"
                              : job.status === "processing"
                                ? "bg-[#ECFEFF] text-[#0891B2] border border-[#A5F3FC]"
                                : "bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0]"
                        }
                      >
                        {job.status === "processing" && (
                          <span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-[#2563EB]" />
                        )}
                        {job.status}
                      </Badge>
                    </div>
                    <div className="mt-2">
                      <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
                          style={{
                            width: `${job.totalFiles > 0 ? (job.processedFiles / job.totalFiles) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-xs text-[#475569]">
                        <span>
                          {job.processedFiles} / {job.totalFiles} files
                        </span>
                        <span>
                          {Math.round(
                            job.totalFiles > 0
                              ? (job.processedFiles / job.totalFiles) * 100
                              : 0,
                          )}
                          %
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Job Detail */}
        <Card className="bg-white border border-[#E2E8F0] shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-[#0F172A] font-display">
              <FileArchive className="h-4 w-4 text-[#2563EB]" />
              Archive Contents
            </CardTitle>
            <CardDescription className="text-[#475569]">
              {selectedJob
                ? `${selectedJob.filename} — ${selectedJob.totalFiles} files`
                : "Select a job to inspect"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedJob ? (
              <div className="flex flex-col items-center justify-center py-8 text-[#475569]">
                <FolderOpen className="mb-2 h-8 w-8 opacity-50" />
                <p className="text-sm">
                  Select a migration job to view contents
                </p>
              </div>
            ) : selectedJob.status === "processing" ? (
              <div className="space-y-2">
                {(() => {
                  const els: React.ReactNode[] = [];
                  for (let i = 0; i < 6; i++) {
                    els.push(
                      <Skeleton key={`skeleton-${i}`} className="h-8 w-full" />,
                    );
                  }
                  return els;
                })()}
              </div>
            ) : (
              <ScrollArea className="h-80">
                <div className="space-y-1">
                  {selectedJob.entries.map((entry, idx) => (
                    <div
                      key={entry.name}
                      data-ocid={`migration.entry.${entry.name}`}
                      className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-[#F8FAFC] ${
                        idx % 3 === 0
                          ? "tile-accent-blue"
                          : idx % 3 === 1
                            ? "tile-accent-cyan"
                            : "tile-accent-coral"
                      }`}
                    >
                      {getFileIcon(entry.type)}
                      <span className="flex-1 truncate text-[#0F172A]">
                        {entry.name}
                      </span>
                      <span className="text-xs text-[#475569]">
                        {formatBytes(entry.size)}
                      </span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}

            {selectedJob?.status === "completed" && (
              <div className="mt-4 flex items-center gap-2 rounded-md bg-[#EFF6FF] p-3 text-[#1D4ED8]">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm">
                  Migration completed successfully
                </span>
              </div>
            )}

            {selectedJob?.status === "failed" && (
              <div className="mt-4 flex items-center gap-2 rounded-md bg-[#FEF2F2] p-3 text-[#DC2626]">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">
                  {selectedJob.error || "Migration failed"}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
