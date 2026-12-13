import type { LanguagePreference } from "../shared/types";

const mainText = {
  zh: {
    chooseProjectCreateTitle: "选择或创建 Scatter 项目文件夹",
    chooseProjectOpenTitle: "打开 Scatter 项目文件夹",
    chooseAttachmentsTitle: "选择要添加到 Scatter 的附件",
    projectMissingError: "项目文件夹已不存在，请从项目列表中移除后重新添加。"
  },
  en: {
    chooseProjectCreateTitle: "Choose or create a Scatter project folder",
    chooseProjectOpenTitle: "Open a Scatter project folder",
    chooseAttachmentsTitle: "Choose attachments for Scatter",
    projectMissingError: "The project folder no longer exists. Remove it from the project list and add it again."
  }
} satisfies Record<LanguagePreference, Record<string, string>>;

type MainTextKey = keyof typeof mainText.zh;

export function tMain(language: LanguagePreference, key: MainTextKey, values: Record<string, string | number> = {}): string {
  const dictionary = mainText[language] ?? mainText.zh;
  return dictionary[key].replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match
  );
}
