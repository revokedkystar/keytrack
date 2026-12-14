import { Inter } from "next/font/google";

// Apple devices render San Francisco from the system stack; Inter only covers everything else.
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
