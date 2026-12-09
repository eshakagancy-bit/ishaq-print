import type { ComponentProps } from "react";

export default function BlogLink(props: ComponentProps<"a">) {
  // A full request rechecks publication visibility on every blog navigation.
  return <a {...props} data-blog-navigation />;
}
