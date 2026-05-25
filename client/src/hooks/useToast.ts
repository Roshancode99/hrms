import { toast } from 'sonner';

interface ToastOptions {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive' | 'success';
  duration?: number;
}

export const useToast = () => {
  const showToast = ({
    title,
    description,
    variant = 'default',
    duration = 3000,
  }: ToastOptions) => {
    switch (variant) {
      case 'destructive':
        toast.error(title, {
          description,
          duration,
        });
        break;
      case 'success':
        toast.success(title, {
          description,
          duration,
        });
        break;
      default:
        toast(title, {
          description,
          duration,
        });
    }
  };

  return { toast: showToast };
};