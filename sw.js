self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  const action=event.data?.json().event;
  const messages={open:'Your love opened your wish!',spin:'Your love unwrapped a gift! Tap to see it.',reply:'Your love sent a reply. Tap to read it.'};
  event.waitUntil(Promise.all([self.clients.matchAll({type:'window',includeUncontrolled:true}).then(tabs=>{
    for(const tab of tabs)tab.postMessage('wish-update');
  }),self.registration.showNotification('Wishfully 💌',{
    body:messages[action],
    icon:new URL('icon.png',self.registration.scope).href,
    tag:event.data?.json().event+'-'+Date.now()
  })]));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL('./#inbox',self.registration.scope).href));
});
