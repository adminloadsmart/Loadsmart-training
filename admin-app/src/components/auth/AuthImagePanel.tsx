import Image from 'next/image';

export default function AuthImagePanel() {
  return (
    <div className="relative hidden h-full w-full overflow-hidden md:block">
      <Image
        src="/assets/AuthImage1.png"
        alt=""
        aria-hidden="true"
        fill
        priority
        sizes="(min-width: 768px) 50vw, 0vw"
        className="object-cover"
      />
    </div>
  );
}
