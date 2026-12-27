// The website's connection to your Google Sheet. Prices, stock and opening hours are changed in the sheet, not here.
window.KISSA = {
  ordering: {
    live: false,       // set to true only after a successful test order
    endpoint: '',      // the Web app URL from Apps Script, ending in /exec
  },
  venmo: '',           // left out of this portfolio copy
  // Shown while the sheet loads, and until ordering is live. After that the sheet's menu replaces it. "wash" sets the watercolour behind each drink.
  menu: [
    { id: 'matcha-einspanner', name: 'Matcha Einspanner', about: 'Yame matcha with signature creme top.', price: 7, wash: ['#bcd59a', '#f3d3d8'] },
    { id: 'hojicha-einspanner', name: 'Hojicha Einspanner', about: 'Medium roast hojicha with signature creme top.', price: 7, wash: ['#f0c6bd', '#f4e3c9'] },
    { id: 'double-matcha-latte', name: 'Double Matcha Latte', about: 'Yame matcha with matcha creme top.', price: 7.5, wash: ['#b9d6b9', '#b4cdea'] },
    { id: 'minecraft-latte', name: 'Minecraft Latte', about: 'Medium roast hojicha with matcha creme top.', price: 7.5, wash: ['#b4cdea', '#cfdfae'] },
    { id: 'banana-pudding-matcha', name: 'Banana Pudding Matcha', about: 'Yame matcha with banana pudding top.', price: 8, wash: ['#f6e2ae', '#f2bfca'] },
    { id: 'black-sesame-hojicha-latte', name: 'Black Sesame Hojicha Latte', about: 'Medium roast hojicha with black sesame creme top.', price: 8, wash: ['#cfc6e6', '#f0cdd2'] },
  ],
};
