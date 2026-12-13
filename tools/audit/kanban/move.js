window.enableMove = card => {
  const button = document.createElement('button');
  button.textContent = 'Iniciar →';
  button.setAttribute('aria-label','Iniciar '+card.textContent);
  button.onclick = () => {
    document.querySelector('#doing').append(card);
    button.remove();
    card.tabIndex = -1;
    card.focus();
    count();
  };
  card.append(button);
};
