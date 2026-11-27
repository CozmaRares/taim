import { By, PageElement } from "@/serenity/web";

export const element = (id: string, name: string) =>
    PageElement.located(By.testId(id)).describedAs(name);
