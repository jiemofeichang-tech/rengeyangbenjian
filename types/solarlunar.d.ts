declare module "solarlunar" {
  export interface LunarResult {
    gzYear: string;
    gzMonth: string;
    gzDay: string;
  }

  const solarLunar: {
    solar2lunar: (year: number, month: number, day: number) => LunarResult;
  };

  export default solarLunar;
}
