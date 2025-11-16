import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function usePageTransition() {
  // Retorna sempre false para desativar a simulação de carregamento
  return false;
}