import { ImageResponse } from "next/og";
import { AppMark } from "@/components/shell/AppMark";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon(): ImageResponse {
  return new ImageResponse(<AppMark size={512} />, size);
}
