import Image from "next/image";

const SRC = {
  cassette: "/brand/icons/cassette.png",
  vinyl: "/brand/icons/vinyl.png",
  boombox: "/brand/icons/boombox.png",
  guitar: "/brand/icons/guitar.png",
  mixer: "/brand/icons/mixer.png",
  sunglasses: "/brand/icons/sunglasses.png",
  cube: "/brand/icons/cube.png",
  crate: "/brand/icons/crate.png",
} as const;

export type ThemeIconName = keyof typeof SRC;

type ThemeIconProps = {
  name: ThemeIconName;
  size?: number;
  className?: string;
};

/** 90s sticker-style icon that matches the site artwork. Decorative: the label next to it carries the meaning. */
export default function ThemeIcon({ name, size = 24, className = "" }: ThemeIconProps) {
  return (
    <Image
      src={SRC[name]}
      alt=""
      width={size}
      height={size}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
