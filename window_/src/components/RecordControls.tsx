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
    setMicMix,
    setStatus,
    setOutputOverride,
    setDefaultDir,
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

  const startStop = async () => {
    if (isRecording) {
      try {
        const meta = await api.stopRecording();
        setStatus({ kind: "idle" });
        setOutputOverride(null);
        // eslint-disable-next-line no-console
        console.info(`Saved ${meta.output_path} (${meta.duration_seconds.toFixed(1)}s)`);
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
          <button className="save-as" onClick={chooseDefaultDir} disabled={isRecording}>
            默认目录…
          </button>
          <button className="save-as" onClick={chooseSavePath} disabled={isRecording}>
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
      <button className={`record-button ${isRecording ? "stop" : "start"}`} onClick={startStop}>
        {isRecording ? `停止（${formatTime(elapsed)}）` : "开始录音"}
      </button>
    </section>
  );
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
