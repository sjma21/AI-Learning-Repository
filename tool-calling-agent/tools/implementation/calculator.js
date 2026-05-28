export async function calculator(expression) {
    try {
      const result = eval(expression);
  
      return {
        success: true,
        result,
      };
  
    } catch (error) {
      return {
        success: false,
        error: "Invalid mathematical expression",
      };
    }
  }