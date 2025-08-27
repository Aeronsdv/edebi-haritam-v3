"use client"

import { motion } from 'framer-motion';

const BackSpark = () => {
    return (
        <motion.div
            initial={{ opacity: 0}}
            animate={{ opacity: 1}}
            transition={{ duration: 1.5, delay: 0}}
        >
            <div className="pointer-events-none fixed top-0 light w-full h-full user-select-none z-[0] bg-[radial-gradient(ellipse_80%_50%_at_50%-20%,rgba(179,207,255,0.35),transparent)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%-20%,rgba(120,119,198,.4),transparent)]"></div>
        </motion.div> 
     );
}
 
export default BackSpark;