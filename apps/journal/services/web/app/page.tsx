"use client";

import { Card } from "@/components/ui/card";
import { Flex } from "@/components/ui/flex";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { Modal } from "@/components/ui/modal";
import { Footer } from "@/components/footer";



export default function Home() {

    return (
        <Flex as="main" direction="column" justify="between" className="flex-1 w-full">
            <Flex direction="column" align="center" gap="lg" className="flex-1 px-4 pt-24">
                <Text as="h1" font="articleTitle" size="7xl" className="font-bold">
                    The Contraction
                </Text>

                <Card width="md" padding="lg">
                    <Text as="p" font="body" size="lg" >
                        A personal archive of TeX-authored articles.
                    </Text>
                </Card>

            </Flex>
            <Footer />

        </Flex>
    );
}
