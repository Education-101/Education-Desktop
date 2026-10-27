export // Get branch color and icon
const getBranchStyle = (branch?: string | null) => {
  const styles = {
    informatique: {
      bg: 'bg-blue-100',
      text: 'text-blue-700',
      border: 'border-blue-200',
      gradient: 'from-blue-500 to-blue-600',
    },
    science: {
      bg: 'bg-green-100',
      text: 'text-green-700',
      border: 'border-green-200',
      gradient: 'from-green-500 to-green-600',
    },
    economic: {
      bg: 'bg-yellow-100',
      text: 'text-yellow-700',
      border: 'border-yellow-200',
      gradient: 'from-yellow-500 to-yellow-600',
    },
    sport: {
      bg: 'bg-orange-100',
      text: 'text-orange-700',
      border: 'border-orange-200',
      gradient: 'from-orange-500 to-orange-600',
    },
    physic: {
      bg: 'bg-purple-100',
      text: 'text-purple-700',
      border: 'border-purple-200',
      gradient: 'from-purple-500 to-purple-600',
    },
    technique: {
      bg: 'bg-red-100',
      text: 'text-red-700',
      border: 'border-red-200',
      gradient: 'from-red-500 to-red-600',
    },
    default: {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-200',
      gradient: 'from-slate-500 to-slate-600',
    },
  };
  return styles[branch?.toLowerCase() as keyof typeof styles] || styles.default;
};