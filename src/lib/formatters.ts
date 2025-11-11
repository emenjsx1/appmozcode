export const formatCurrency = (amount: number): string => {
  // Usando Intl.NumberFormat para formatação de moeda MZN
  return new Intl.NumberFormat('pt-MZ', {
    style: 'currency',
    currency: 'MZN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

// Alternativamente, se preferir o formato 'MT 950.00'
export const formatMetical = (amount: number): string => {
  return `MT ${amount.toFixed(2).replace('.', ',')}`;
};