export const formatINR = (num) => {
  if (num == null || isNaN(num)) {
    return "0";
  }
  return Number(num).toLocaleString("en-IN");
};

export const parseINR = (text) => Number(text.replace(/,/g, ""));
