self.addEventListener('push',event=>{
  const reply=event.data?.json().event==='reply';
  event.waitUntil(self.registration.showNotification('Wishfully 💌',{
    body:reply?'Your love sent a reply. Tap to read it.':'Your love opened your wish!',
    icon:new URL('icon.png',self.registration.scope).href,
    tag:event.data?.json().event+'-'+Date.now()
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL('./#inbox',self.registration.scope).href));
});
