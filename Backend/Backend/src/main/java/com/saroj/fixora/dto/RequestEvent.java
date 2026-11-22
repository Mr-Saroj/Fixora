
package com.saroj.fixora.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RequestEvent {

    private String event;
    private String requestId;
    private String category;
    private String location;
    private String city;
}
