import { describe, expect, it } from "vitest";
import { birthInput, birthMd, dateMask, mdsOf, nextDays, parseBirth } from "@/lib/birthday";

describe("aniversário", () => {
  it("máscara", () => { expect(dateMask("25121998")).toBe("25/12/1998"); expect(dateMask("251")).toBe("25/1"); expect(dateMask("25/")).toBe("25"); });
  it("lê a data e recusa as impossíveis", () => {
    expect(parseBirth("25/12/1998")).toBe("1998-12-25");
    expect(parseBirth("29/02/2000")).toBe("2000-02-29");
    for (const d of ["31/02/2000", "29/02/2001", "00/01/2000", "25/13/1998", "25/12/98", "01/01/2999", "01/01/1899", ""]) expect(parseBirth(d)).toBeNull();
    expect(birthInput("1998-12-25")).toBe("25/12/1998");
    expect(birthMd("1998-12-25")).toBe(1225);
  });
  it("29/02 é comemorado em 28/02 nos anos comuns", () => {
    expect(mdsOf(new Date(2027, 1, 28))).toEqual([228, 229]);
    expect(mdsOf(new Date(2028, 1, 28))).toEqual([228]);
    expect(mdsOf(new Date(2028, 1, 29))).toEqual([229]);
  });
  it("a semana atravessa o ano", () => expect(nextDays(4, new Date(2026, 11, 30, 23, 50)).flatMap((d) => d.mds)).toEqual([1230, 1231, 101, 102]));
});
