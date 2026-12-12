import React, { useRef, useState, Suspense } from 'react'


import "./frontContainer.scss"
import { PageIndex1 } from "@/views/page1/index"


const FrontContainers = (props: any) => {
    const { activeValue } = props

    // const [inProp, setInProp] = useState(false);

    // const [isHovered, setIsHovered] = useState(false);
    // const nodeRef = useRef<HTMLDivElement>(null); // 解决 React 严格模式警告

    return (
        <div className="font-container-box">
            <div className="text-test">test123 : {activeValue}</div>
          
            {/* 第一页 */}
            <div className="page-index-common">
                {activeValue == 0 &&
                    <div>
                        <PageIndex1 />
                    </div>
                }
                {activeValue == 1 && <div className="text-test1">第二页</div>}
                {activeValue == 2 && <div className="text-test1">第三页</div>}
                {activeValue == 3 && <div className="text-test1">第四页</div>}
                {activeValue == 4 && <div className="text-test1">第四页</div>}
            </div>
        </div>
    )
}

export const FrontContainer = React.memo(FrontContainers); 