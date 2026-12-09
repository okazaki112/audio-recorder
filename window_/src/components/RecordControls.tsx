import { useEffect, useState } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { api } from "../api";
import { useRecorder } from "../store";

export default function RecordControls() {
  const {
    selectedPid,
    micMix,
    status,
    defaultDir,
    outputOverride,
    lastSaved,
    setMicMix,
    setStatus,
    setOutputOverride,
    setDefaultDir,
    setLastSaved,
    setError,
    processes,
  } = useRecorder();
  const [elapsed, setElapsed] = useState(0);

  const isRecording = status.kind === "recording";

  useEffect(() => {
    if (!isRecording) {
      setElapsed(0);
      return;
    }
    const start = new Date(status.started_at_iso).getTime();
    const tick = () => setElapsed(Math.max(0, (Date.now() - start) / 1000));
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [isRecording, status]);

  /** Backend resolves the target: plain folder, or parent folder with the file highlighted. */
  const openFolder = async (select?: string | null) => {
    try {
      await api.openRecordingsDir(select);
    } catch (e) {
      setError(`打开保存目录失败：${e}`);
    }
  };

  const startStop = async () => {
    if (isRecording) {
      try {
        const meta = await api.stopRecording();
        setStatus({ kind: "idle" });
        setOutputOverride(null);
        setLastSaved(meta);
      } catch (e) {
        setError(`停止录音失败：${e}`);
      }
      return;
    }
    if (selectedPid == null) {
      setError("请先选择要录制的应用。");
      return;
    }
    const proc = processes.find((p) => p.pid === selectedPid);
    try {
      const result = await api.startRecording({
        pid: selectedPid,
        mic_mix: micMix,
        output_path: outputOverride ?? undefined,
        source_app: proc?.display_name ?? proc?.exe_basename,
      });
      setStatus(result);
    } catch (e) {
      setError(`开始录音失败：${e}`);
    }
  };

  const chooseDefaultDir = async () => {
    try {
      const chosen = await open({
        directory: true,
        title: "选择默认保存目录",
        defaultPath: defaultDir || undefined,
      });
      if (typeof chosen !== "string") return;
      const applied = await api.setDefaultRecordingsDir(chosen);
      setDefaultDir(applied);
      setOutputOverride(null);
    } catch (e) {
      setError(`设置默认目录失败：${e}`);
    }
  };

  const chooseSavePath = async () => {
    const chosen = await save({
      title: "保存录音为",
      defaultPath: defaultDir || undefined,
      filters: [{ name: "MP3 音频", extensions: ["mp3"] }],
    });
    if (chosen) setOutputOverride(chosen);
  };

  return (
    <section className="controls">
      <div className="control-row">
        <label className="mic-toggle">
          <input
            type="checkbox"
            checked={micMix}
            onChange={(e) => setMicMix(e.target.checked)}
            disabled={isRecording}
          />
          混合麦克风
        </label>
        <div className="save-buttons">
          <button
            className="save-as"
            onClick={() => void openFolder()}
            title="打开当前默认保存目录"
          >
            打开目录
          </button>
          <button className="save-as" onClick={() => void chooseDefaultDir()} disabled={isRecording}>
            默认目录…
          </button>
          <button className="save-as" onClick={() => void chooseSavePath()} disabled={isRecording}>
            另存为…
          </button>
        </div>
      </div>
      <p className="output-path">
        {outputOverride
          ? truncate(outputOverride)
          : defaultDir
            ? `默认：${truncate(defaultDir)}/`
            : "默认文件夹…"}
      </p>
      <button className={`record-button ${isRecording ? "stop" : "start"}`} onClick={() => void startStop()}>
        {isRecording ? `停止（${formatTime(elapsed)}）` : "开始录音"}
      </button>
      {lastSaved && !isRecording && (
        <div className="last-saved">
          <div className="last-saved-info">
            <span className="last-saved-label">已保存</span>
            <span className="last-saved-file" title={lastSaved.output_path}>
              {basename(lastSaved.output_path)}
            </span>
            <span className="last-saved-duration">{lastSaved.duration_seconds.toFixed(1)}s</span>
          </div>
          <div className="last-saved-actions">
            <button
              className="reveal-button"
              onClick={() => void openFolder(lastSaved.output_path)}
              title="在资源管理器中选中这个文件"
            >
              定位文件
            </button>
            <button
              className="dismiss-button"
              onClick={() => setLastSaved(null)}
              aria-label="关闭保存提示"
              title="关闭"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function basename(p: string): string {
  const parts = p.split(/[\\/]/);
  return parts[parts.length - 1] || p;
}

function truncate(p: string, max = 56): string {
  if (p.length <= max) return p;
  return "…" + p.slice(p.length - max + 1);
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
