// The site's own confirm and message boxes, used instead of the browser's.
const open = (message: string, buttons: { label: string; className: string; value: string }[]) =>
  new Promise<string>(resolve => {
    const box = document.createElement('dialog');
    box.className = 'card ask';
    const text = document.createElement('p');
    text.textContent = message;
    const form = document.createElement('form');
    form.method = 'dialog';
    for (const { label, className, value } of buttons) {
      const button = document.createElement('button');
      button.className = className;
      button.value = value;
      button.textContent = label;
      form.append(button);
    }
    box.append(text, form);
    // Clicking the dimmed background or pressing Esc cancels.
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.addEventListener('close', () => { box.remove(); resolve(box.returnValue); });
    (document.querySelector('.adm') || document.body).append(box);
    box.showModal();
  });

export const ask = async (message: string, yes = 'Evet, sil') =>
  (await open(message, [
    { label: 'Vazgeç', className: 'ghost', value: '' },
    { label: yes, className: 'btn', value: 'yes' },
  ])) === 'yes';

export const tell = async (message: string) => {
  await open(message, [{ label: 'Tamam', className: 'btn', value: 'ok' }]);
};
