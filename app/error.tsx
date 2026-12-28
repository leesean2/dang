"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <><h1>화면을 만들지 못했습니다</h1><button type="button" className="secondary" onClick={reset}>다시 시도</button></>;
}
