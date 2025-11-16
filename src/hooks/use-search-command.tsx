import * as React from 'react';

interface SearchCommandContextType {
  isSearchOpen: boolean;
  setSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSearch: () => void;
}

const SearchCommandContext = React.createContext<SearchCommandContextType | undefined>(undefined);

export const SearchCommandProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);

  const toggleSearch = React.useCallback(() => {
    setIsSearchOpen(prev => !prev);
  }, []);

  const value = React.useMemo(() => ({
    isSearchOpen,
    setSearchOpen: setIsSearchOpen,
    toggleSearch,
  }), [isSearchOpen, toggleSearch]);

  return (
    <SearchCommandContext.Provider value={value}>
      {children}
    </SearchCommandContext.Provider>
  );
};

export const useSearchCommand = () => {
  const context = React.useContext(SearchCommandContext);
  if (context === undefined) {
    throw new Error('useSearchCommand must be used within a SearchCommandProvider');
  }
  return context;
};