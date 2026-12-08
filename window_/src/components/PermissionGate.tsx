import { relaunch } from "@tauri-apps/plugin-process";
import { api } from "../api";

interface Props {
  onRetry: () => void;
}

export default function PermissionGate({ onRetry }: Props) {
  return (
    <div className="permission-gate">
      <h2>需要录音权限</h2>
      <p>
        录制其他应用的音频需要授予相应权限。本应用只保存音频，不会录制画面。
      </p>
      <ol>
        <li>点击下方<strong>打开隐私设置</strong>。</li>
        <li>为<em>录音机</em>开启相应权限。</li>
        <li>重启应用使权限生效。</li>
      </ol>
      <div className="permission-buttons">
        <button onClick={() => api.openSystemSettings("screenrecording")}>
          打开隐私设置
        </button>
        <button onClick={() => relaunch()}>重启应用</button>
        <button onClick={onRetry}>我已授权</button>
      </div>
    </div>
  );
}
