// X のリフレッシュトークンを更新して GitHub Secrets に書き戻す。
// リフレッシュトークンは使わないまま約 6 か月で失効するので、
// refresh-x-token ワークフローから定期的に実行する。
import { rotateRefreshToken } from "./x-oauth.ts";

await rotateRefreshToken();
