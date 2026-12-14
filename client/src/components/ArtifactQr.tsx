import { useEffect, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { slugify } from '@musequest/shared';
import { drawArtifactQr, scanUrl } from '../lib/qr';
import { toast } from '../stores/uiStore';

/** The printable QR label for one artifact: the code, with the artifact's name under it. */
export function ArtifactQr({ id, name, onTrail }: { id: string; name: string; onTrail: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const url = scanUrl(id);

  useEffect(() => {
    let live = true;
    setReady(false);
    if (canvas.current) {
      void drawArtifactQr(canvas.current, url, name).then((ok) => live && setReady(ok));
    }
    return () => {
      live = false;
    };
  }, [url, name]);

  const fileName = `qr-${slugify(name) || 'artifact'}.png`;

  const download = () => {
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  };

  const print = () => {
    const src = canvas.current?.toDataURL('image/png');
    const w = src ? window.open('', '_blank') : null;
    if (!src || !w) {
      toast({ title: 'Could not open the print window', message: 'Download the PNG and print it instead.', tone: 'bad' });
      return;
    }
    w.document.title = `QR code: ${name}`;
    const img = w.document.createElement('img');
    img.src = src;
    img.alt = `QR code for ${name}`;
    img.style.width = '9cm';
    img.onload = () => {
      w.focus();
      w.print();
    };
    w.document.body.style.margin = '2cm';
    w.document.body.appendChild(img);
  };

  return (
    <div className="qr-label">
      <p className="muted">
        Print this and place it beside the object. Visitors scan it with their phone camera to open this object’s riddle on their
        trail, then answer it for points.
      </p>
      {!onTrail ? (
        <div className="notice notice--warn" role="note">
          This artifact isn’t in a trail yet, so scanning it says it isn’t on a trail. Add it to a published trail on the Quests page.
        </div>
      ) : null}
      <canvas ref={canvas} className="qr-label__canvas" role="img" aria-label={`QR code for ${name}, with its name underneath`} />
      <p className="qr-label__url">
        Opens <code>{url}</code>
      </p>
      <div className="form-actions">
        <button type="button" className="btn btn--sm" onClick={download} disabled={!ready}>
          <Download aria-hidden="true" /> Download PNG
        </button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={print} disabled={!ready}>
          <Printer aria-hidden="true" /> Print
        </button>
      </div>
    </div>
  );
}
