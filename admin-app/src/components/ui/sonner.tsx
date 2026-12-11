import { Toaster as Sonner } from 'sonner';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      closeButton
      duration={4200}
      visibleToasts={4}
      gap={10}
      icons={{
        success: <CheckCircle2 className="h-[18px] w-[18px] text-green-600" />,
        error: <AlertCircle className="h-[18px] w-[18px] text-red-600" />,
        warning: <TriangleAlert className="h-[18px] w-[18px] text-amber-600" />,
        info: <Info className="h-[18px] w-[18px] text-sky-600" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:min-h-[56px] group-[.toaster]:items-start group-[.toaster]:gap-3 group-[.toaster]:rounded-lg group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:bg-card group-[.toaster]:px-4 group-[.toaster]:py-3 group-[.toaster]:text-card-foreground group-[.toaster]:shadow-[0_16px_36px_rgba(15,23,42,0.16)]',
          title:
            'group-[.toast]:text-[13.5px] group-[.toast]:font-semibold group-[.toast]:leading-5 group-[.toast]:text-card-foreground',
          description:
            'group-[.toast]:mt-1 group-[.toast]:text-[12.5px] group-[.toast]:font-medium group-[.toast]:leading-5 group-[.toast]:text-muted-foreground',
          icon: 'group-[.toast]:mt-0.5 group-[.toast]:shrink-0 group-[.toast]:rounded-full group-[.toast]:bg-muted group-[.toast]:p-1',
          success:
            'group-[.toaster]:border-l-4 group-[.toaster]:border-l-success',
          error: 'group-[.toaster]:border-l-4 group-[.toaster]:border-l-error',
          warning:
            'group-[.toaster]:border-l-4 group-[.toaster]:border-l-warning',
          info: 'group-[.toaster]:border-l-4 group-[.toaster]:border-l-info',
          closeButton:
            'group-[.toast]:border-border group-[.toast]:bg-card group-[.toast]:text-muted-foreground group-[.toast]:shadow-sm group-[.toast]:transition-colors group-[.toast]:hover:bg-muted group-[.toast]:hover:text-card-foreground',
          actionButton:
            'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton:
            'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
