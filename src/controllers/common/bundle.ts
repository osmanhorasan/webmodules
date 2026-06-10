/**
 * @fileoverview JSON → HTML dönüştürücü (JsonConverter)
 * @module common/bundle
 *
 * Ne iş yapar?
 * `HTMLElementTypes` JSON ağacını HTML string'e ve tarayıcı DOM'una (`render`) çevirir. Singleton olarak default export edilir.
 *
 * Nerede kullanılır?
 * - controllers/editor/editor.controllers.ts — sayfa/element/navigation DOM render
 */
class JsonConverter {
  selfClosingTags: string[];

  constructor() {
    this.selfClosingTags = [
      "area",
      "base",
      "br",
      "col",
      "command",
      "embed",
      "hr",
      "img",
      "input",
      "keygen",
      "link",
      "meta",
      "param",
      "source",
      "track",
      "wbr",
    ];
  }
  convertToElement(element: any) {
    // check if the element has 'tag' attribute
    if (Object.keys(element).indexOf("tag") == -1) {
      return element.content;
    }
    // check if the element has 'content' attribute
    if (Object.keys(element).indexOf("content") !== -1) {
      return this.getStart(element) + element.content + this.getEnd(element);
    }

    // loop through the children attribute if there is any
    if (Object.keys(element).indexOf("children") !== -1) {
      let string = "";
      element.children.forEach((subElement: any) => {
        string += this.convertToElement(subElement);
      });
      return this.getStart(element) + string + this.getEnd(element);
    }
    return (
      this.getStart(element) +
      (this.selfClosingTags.indexOf(element.tag) == -1
        ? this.getEnd(element)
        : "")
    );
  }
  // create a string base on the attributes given
  attributesParser(attributes: any) {
    let attributesString = "";
    for (let attribute in attributes) {
      attributesString += " " + attribute + '="' + attributes[attribute] + '"';
    }
    return attributesString;
  }
  // create the start of the element. eg: <element attribute="" ...>
  getStart(element: any) {
    let start;
    if (Object.keys(element).indexOf("attributes") !== -1) {
      return (start =
        "<" + element.tag + this.attributesParser(element.attributes) + ">");
    } else {
      return (start = "<" + element.tag + ">");
    }
  }
  // create the start of the element. eg: </element>
  getEnd(element: any) {
    return "</" + element.tag + ">";
  }

  // HTML string'ini DOM'a ekle (daha kullanışlı)
  render(element: any, target: HTMLElement | string = "body") {
    const htmlString = this.convertToElement(element);
    const container = typeof target === "string" 
      ? document.querySelector(target) as HTMLElement
      : target;
    
    if (container) {
      container.insertAdjacentHTML("beforeend", htmlString);
      return container.lastElementChild;
    }
    return null;
  }
}

export default new JsonConverter();
