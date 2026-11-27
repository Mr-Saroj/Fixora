
package com.saroj.fixora.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RequestEvent {

    private String requestId;
    private String category;
    private String location;
    private String city;
    private String customerEmail;
}
