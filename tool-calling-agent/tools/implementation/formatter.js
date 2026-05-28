export async function formatText(text, style) {
    let formattedText = text;
  
    switch (style) {
  
      case "professional":
        formattedText =
          `Hello,\n\n${text}\n\nRegards`;
        break;
  
      case "formal":
        formattedText =
          `Dear Sir/Madam,\n\n${text}\n\nSincerely`;
        break;
  
      case "casual":
        formattedText =
          `Hey!\n${text}`;
        break;
  
      case "grammar_fix":
        formattedText =
          text.charAt(0).toUpperCase() +
          text.slice(1);
        break;
  
      default:
        formattedText = text;
    }
  
    return {
      success: true,
      formattedText,
    };
  }