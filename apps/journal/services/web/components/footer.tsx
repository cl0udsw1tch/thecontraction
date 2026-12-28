import { Flex } from "./ui/flex";
import { Link } from "./ui/link";

const CONTACT_EMAIL = "you@example.com"; // placeholder
const LINKEDIN_URL = "https://linkedin.com/in/placeholder"; // placeholder

export function Footer() {
    return (
        <Flex
            as="footer"
            justify="center"
            gap="lg"
            className="w-full border-t border-border-a0 px-6 py-6"
        >
            <Link href={`mailto:${CONTACT_EMAIL}`} tone="muted">
                Contact Me
            </Link>
            <Link href={LINKEDIN_URL} tone="muted">
                LinkedIn
            </Link>
        </Flex>
    );
}
