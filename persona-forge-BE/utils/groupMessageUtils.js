/**
 * Utility functions for group message formatting and processing
 */

/**
 * Format message with character/persona name prefix
 * @param {string} name - Character or persona name
 * @param {string} content - Message content
 * @returns {string} Formatted message
 */
export const formatMessageWithName = (name, content) => {
    if (!content) return `${name}: `;
  
    const trimmedContent = content.trim();
    const namePrefixPattern = new RegExp(`^${name}\\s*:\\s*`, "i");
  
    if (namePrefixPattern.test(trimmedContent)) {
      return trimmedContent.replace(namePrefixPattern, `${name}: `);
    }
  
    return `${name}: ${trimmedContent}`;
  };
  
  /**
   * Ensure response ends with complete sentence
   * @param {string} content - Message content
   * @returns {string} Content with complete sentences
   */
  export const ensureCompleteSentence = (content) => {
    if (!content) return content;
  
    const trimmed = content.trim();
    const endsWithPunctuation = /[.!?][\s]*$/.test(trimmed);
  
    if (!endsWithPunctuation) {
      const lastSentenceMatch = trimmed.match(/^(.*[.!?])/);
      if (lastSentenceMatch) {
        return lastSentenceMatch[1].trim();
      }
      return trimmed + ".";
    }
  
    return trimmed;
  };
  
  /**
   * Clean character response and remove other characters' dialogue
   * @param {string} content - Raw AI response
   * @param {string} currentCharacterName - Current character's name
   * @param {Array} allCharacters - All characters in group
   * @param {string} personaName - User's persona name
   * @returns {string} Cleaned content
   */
  export const cleanCharacterResponse = (
    content,
    currentCharacterName,
    allCharacters,
    personaName
  ) => {
    if (!content) return "";
  
    let cleanContent = content
      .replace(new RegExp(`^${currentCharacterName}\\s*:\\s*`, "i"), "")
      .trim();
  
    const otherNames = [
      personaName,
      ...allCharacters
        .filter((c) => c.name !== currentCharacterName)
        .map((c) => c.name),
    ];
  
    const lines = cleanContent.split("\n");
    const validLines = [];
  
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) {
        validLines.push(line);
        continue;
      }
  
      let isOtherCharacterDialogue = false;
  
      for (const name of otherNames) {
        const nameColonPattern = new RegExp(`^${name}\\s*:`, "i");
        const nameActionPattern = new RegExp(
          `^${name}\\s+(would|might|says|thinks|probably)`,
          "i"
        );
        const quotedPattern = new RegExp(
          `${name}\\s*:\\s*["']|["']\\s*-\\s*${name}`,
          "i"
        );
  
        if (
          nameColonPattern.test(trimmedLine) ||
          nameActionPattern.test(trimmedLine) ||
          quotedPattern.test(trimmedLine)
        ) {
          isOtherCharacterDialogue = true;
          console.log(`⚠️ Filtered out line for ${name}:`, trimmedLine);
          break;
        }
      }
  
      if (!isOtherCharacterDialogue) {
        validLines.push(line);
      } else {
        break;
      }
    }
  
    const cleanedContent = validLines.join("\n").trim();
    return ensureCompleteSentence(cleanedContent);
  };
  
  /**
   * Extract AI content from various response formats
   * @param {Object} aiResponse - AI API response
   * @returns {string} Extracted content
   */
  export const extractAIContent = (aiResponse) => {
    if (aiResponse.choices?.[0]?.message) {
      return aiResponse.choices[0].message.content;
    } else if (aiResponse.reply) {
      return aiResponse.reply;
    } else if (typeof aiResponse === "string") {
      return aiResponse;
    }
    throw new Error("Unexpected AI response format");
  };