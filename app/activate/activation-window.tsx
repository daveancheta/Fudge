"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import Image from "next/image";

export default function ActivationWindow() {
  const [characters, setCharacters] = useState(["", "", "", ""]);
  const [notice, setNotice] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const fillFrom = (index: number, value: string) => {
    const entered = value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4 - index);
    if (!entered) {
      setCharacters((previous) => previous.map((character, position) => position === index ? "" : character));
      setNotice("");
      return;
    }

    setCharacters((previous) => {
      const next = [...previous];
      entered.split("").forEach((character, offset) => {
        next[index + offset] = character;
      });
      return next;
    });
    setNotice("");
    inputRefs.current[Math.min(index + entered.length, 3)]?.focus();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (characters.some((character) => !character)) {
      setNotice("Enter all four characters to continue.");
      return;
    }

    setNotice("This screen is a UI preview. Code verification is not connected.");
  };

  return (
    <main className="home-scroll flex min-h-dvh items-center justify-center bg-[#f8f9fc] px-5 py-6 text-[#151821]">
      <section className="w-full max-w-[390px] rounded-[26px] border border-[#dce3f0] bg-white p-7 shadow-[0_14px_34px_rgba(23,40,68,.08)] sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <Image src="/fudge-app-icon.png" alt="" width={42} height={42} className="size-[42px] rounded-xl" />
          <div>
            <p className="text-sm font-semibold tracking-[-0.02em]">Fudge</p>
            <p className="mt-0.5 text-xs text-[#5e697a]">One-time activation</p>
          </div>
        </div>

        <div className="mb-6 flex size-11 items-center justify-center rounded-2xl bg-[#17202e] text-[#c8f36a]">
          <KeyRound aria-hidden="true" className="size-5" />
        </div>

        <h1 className="font-display text-[27px] font-semibold leading-tight tracking-[-.045em]">Activate Fudge</h1>
        <p id="code-instructions" className="mt-2 text-sm leading-6 text-[#5e697a]">
          Enter the 4-character code from your purchase.
        </p>

        <form onSubmit={handleSubmit} className="mt-7">
          <fieldset className="min-w-0">
            <legend className="mb-3 text-xs font-medium text-[#4b5a70]">Activation code</legend>
            <div className="grid w-full min-w-0 grid-cols-4 gap-3">
              {characters.map((character, index) => (
                <input
                  key={index}
                  ref={(element) => { inputRefs.current[index] = element; }}
                  aria-label={`Code character ${index + 1} of 4`}
                  aria-describedby="code-instructions"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  inputMode="text"
                  maxLength={4}
                  value={character}
                  onChange={(event) => fillFrom(index, event.target.value)}
                  onPaste={(event) => {
                    event.preventDefault();
                    fillFrom(index, event.clipboardData.getData("text"));
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !character && index > 0) {
                      inputRefs.current[index - 1]?.focus();
                    } else if (event.key === "ArrowLeft" && index > 0) {
                      inputRefs.current[index - 1]?.focus();
                    } else if (event.key === "ArrowRight" && index < 3) {
                      inputRefs.current[index + 1]?.focus();
                    }
                  }}
                  className="h-[58px] w-full min-w-0 rounded-[14px] border border-[#d9e0eb] bg-[#f3f6fa] text-center font-mono text-2xl font-semibold uppercase tracking-[0.12em] text-[#17202e] outline-none transition focus:border-[#315deb] focus:ring-4 focus:ring-[#315deb]/15"
                />
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[#17202e] px-4 text-sm font-semibold text-white transition hover:bg-[#315deb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315deb] active:scale-[0.99]"
          >
            Continue
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </form>
      </section>
    </main>
  );
}
