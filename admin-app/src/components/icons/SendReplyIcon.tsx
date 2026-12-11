import type { SVGProps } from 'react';

/** The "Send Reply" glyph from the Shipper Query drawer design (Figma 2877:1837). */
export function SendReplyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M7 11.0833L12.25 12.25L7 1.75L1.75 12.25L7 11.0833V11.0833M7 11.0833V6.41667"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
