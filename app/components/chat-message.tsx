import { LogoMark } from "./logo";

export type Message = {
  role: "user" | "assistant";
  content: string;
};

export function ChatMessage({ role, content }: Message) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-3xl rounded-br-md bg-emerald-700 px-4 py-2.5 leading-relaxed wrap-anywhere whitespace-pre-wrap text-white">
          <span className="sr-only">Você: </span>
          {content}
        </p>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <LogoMark className="size-8" />
      <p className="max-w-[65ch] min-w-0 pt-0.5 leading-relaxed wrap-anywhere whitespace-pre-wrap">
        <span className="sr-only">Resposta: </span>
        {content}
      </p>
    </div>
  );
}
