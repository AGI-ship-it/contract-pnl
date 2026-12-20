import { Toast, ToastBody, ToastTitle, useToastController, type ToastIntent } from '@fluentui/react-components';
import { useCallback, type ReactElement } from 'react';

export const TOASTER_ID = 'crm-toaster';

export function useNotify() {
  const { dispatchToast } = useToastController(TOASTER_ID);
  return useCallback(
    (title: string, body?: string, opts: { intent?: ToastIntent; media?: ReactElement } = {}) => {
      dispatchToast(
        <Toast>
          <ToastTitle media={opts.media}>{title}</ToastTitle>
          {body && <ToastBody>{body}</ToastBody>}
        </Toast>,
        { intent: opts.intent ?? 'success', timeout: 4000, position: 'bottom-end' },
      );
    },
    [dispatchToast],
  );
}
